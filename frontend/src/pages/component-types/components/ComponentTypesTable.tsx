import { useEffect, useState } from "react";
import Swal from "sweetalert2";

import type {
    ComponentTypeResponse,
    UpdateComponentTypeRequest,
    ComponentClass,
    ProjectResponse,
    FamilyResponse,
} from "../../../lib/types/componentTypes";

import { deleteComponentType, updateComponentType } from "../../../lib/api/componentTypes.api";
import { listProjects } from "../../../lib/api/projects.api";
import { listFamilies } from "../../../lib/api/families.api";
import { uploadComponentTypeImage } from "../../../lib/api/uploads.api";

import ComponentTypeAssetsModal from "./ComponentTypeAssetsModal";
import "../component-types.css";

import { generateComponentTypeMiniCardPdf } from "../../../lib/pdf/componentTypeCardPdf";

const TYPES: ComponentClass[] = ["CC", "SC", "FF"];

export default function ComponentTypesTable({
                                                data,
                                                onChanged,
                                            }: {
    data: ComponentTypeResponse[];
    onChanged: () => void;
}) {
    const [projects, setProjects] = useState<ProjectResponse[]>([]);
    const [families, setFamilies] = useState<FamilyResponse[]>([]);

    // ✅ MODAL ASSETS
    const [assetsOpen, setAssetsOpen] = useState(false);
    const [assetsPn, setAssetsPn] = useState<string | null>(null);

    function openAssets(partNumber: string) {
        setAssetsPn(partNumber);
        setAssetsOpen(true);
    }
    function closeAssets() {
        setAssetsOpen(false);
        setAssetsPn(null);
    }

    useEffect(() => {
        (async () => {
            try {
                const p = await listProjects();
                setProjects(p ?? []);
            } catch {
                setProjects([]);
            }
        })();
    }, []);

    useEffect(() => {
        (async () => {
            try {
                const f = await listFamilies();
                setFamilies(f ?? []);
            } catch {
                setFamilies([]);
            }
        })();
    }, []);

    async function onEdit(x: ComponentTypeResponse) {
        // ✅ Options projects
        const projectOptions = (projects ?? [])
            .map(
                (p) =>
                    `<option value="${p.id}" ${x.projectId === p.id ? "selected" : ""}>
            ${escapeHtml(p.code)} — ${escapeHtml(p.name)}
          </option>`
            )
            .join("");

        // ✅ Options families
        const familyOptions = (families ?? [])
            .map(
                (f) =>
                    `<option value="${f.id}" ${x.familyId === f.id ? "selected" : ""}>
            ${escapeHtml(f.name)}
          </option>`
            )
            .join("");

        const { value } = await Swal.fire({
            title: `Modifier: ${x.partNumber}`,
            width: 980,
            html: `
        <style>
          .ct-swal-form{ text-align:left; display:grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; align-items:start; }
          .ct-swal-field{ display:flex; flex-direction:column; gap:6px; }
          .ct-swal-label{ font-size:12px; font-weight:800; color:#0f172a; }
          .ct-swal-input{ width:100% !important; margin:0 !important; height:40px; padding:8px 10px; border-radius:12px;
            border:1px solid rgba(15,23,42,0.15); outline:none; box-sizing:border-box; }
          .ct-swal-span-2{ grid-column: span 2; }
          .ct-swal-row{ display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
          .ct-swal-btn{ height:40px; padding:0 12px; border-radius:12px; border:1px solid rgba(15,23,42,0.12);
            background: rgba(15,23,42,0.92); color:#fff; font-weight:900; cursor:pointer; }
          .ct-swal-btn:disabled{ opacity:.6; cursor:not-allowed; }
          .ct-swal-img{ width:52px; height:52px; border-radius:12px; object-fit:cover;
            border:1px solid rgba(15,23,42,0.12); background:#fff; }
          .ct-swal-hint{ font-size:12px; font-weight:700; color:#64748b; }
          .ct-swal-textarea{
            width:100% !important; margin:0 !important;
            padding:10px 10px; border-radius:12px;
            border:1px solid rgba(15,23,42,0.15); outline:none; box-sizing:border-box;
            min-height:110px; resize:vertical;
          }
          @media (max-width:760px){ .ct-swal-form{ grid-template-columns:1fr; } .ct-swal-span-2{ grid-column:span 1; } }
        </style>

        <div class="ct-swal-form">
          <div class="ct-swal-field ct-swal-span-2">
            <div class="ct-swal-label">Fournisseur *</div>
            <input id="supplier" class="ct-swal-input" value="${escapeHtml(x.supplier ?? "")}" />
          </div>

          <div class="ct-swal-field ct-swal-span-2">
            <div class="ct-swal-label">Description</div>
            <textarea id="description" class="ct-swal-textarea" rows="5">${escapeHtml(x.description ?? "")}</textarea>
            <div class="ct-swal-hint">Description longue supportée (multi-lignes).</div>
          </div>

          <div class="ct-swal-field ct-swal-span-2">
            <div class="ct-swal-label">Projet *</div>
            <select id="projectId" class="ct-swal-input">
              <option value="">-- sélectionner --</option>
              ${projectOptions}
            </select>
            ${
                (projects?.length ?? 0) === 0
                    ? `<div class="ct-swal-hint" style="color:#b45309">⚠️ Projets non chargés (vérifie /api/projects)</div>`
                    : ""
            }
          </div>

          <div class="ct-swal-field ct-swal-span-2">
            <div class="ct-swal-label">Famille *</div>
            <select id="familyId" class="ct-swal-input">
              <option value="">-- sélectionner --</option>
              ${familyOptions}
            </select>
            ${
                (families?.length ?? 0) === 0
                    ? `<div class="ct-swal-hint" style="color:#b45309">⚠️ Familles non chargées (vérifie /api/families)</div>`
                    : ""
            }
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Type (CC / SC / FF) *</div>
            <select id="type" class="ct-swal-input">
              <option value="" ${!x.type ? "selected" : ""}>--</option>
              ${TYPES.map((t) => `<option value="${t}" ${x.type === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Image (optionnel) - URL Cloudinary</div>
            <div class="ct-swal-row">
              <input id="imageUrl" class="ct-swal-input" style="flex:1; min-width:260px" value="${escapeHtml(
                x.imageUrl ?? ""
            )}" />
              <button type="button" id="uploadBtn" class="ct-swal-btn">Uploader</button>
              <input type="file" id="fileInput" accept="image/*" style="display:none" />
              <img id="imgPreview" class="ct-swal-img" src="${escapeHtml(x.imageUrl ?? "")}" onerror="this.style.display='none'" />
            </div>
            <div class="ct-swal-hint">Optionnel. Tu peux laisser vide.</div>
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Batch Prefix (optionnel)</div>
            <input id="batchPrefix" class="ct-swal-input" value="${escapeHtml(x.batchPrefix ?? "")}" />
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Batch Digits (optionnel)</div>
            <input id="batchDigits" type="number" class="ct-swal-input" value="${x.batchDigits ?? ""}" />
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Serial Prefix (optionnel)</div>
            <input id="serialPrefix" class="ct-swal-input" value="${escapeHtml(x.serialPrefix ?? "")}" />
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Serial Digits (optionnel)</div>
            <input id="serialDigits" type="number" class="ct-swal-input" value="${x.serialDigits ?? ""}" />
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Rotation</div>
            <input id="rotation" type="number" class="ct-swal-input" value="${x.rotation ?? ""}" />
          </div>

          <div class="ct-swal-field">
            <div class="ct-swal-label">Plis Max</div>
            <input id="plisMax" type="number" class="ct-swal-input" value="${x.plisMax ?? ""}" />
          </div>

          <div class="ct-swal-field ct-swal-span-2">
            <div class="ct-swal-label">Largeur</div>
            <input id="largeur" type="number" step="0.01" class="ct-swal-input" value="${x.largeur ?? ""}" />
          </div>
        </div>
      `,
            didOpen: () => {
                const uploadBtn = document.getElementById("uploadBtn") as HTMLButtonElement | null;
                const fileInput = document.getElementById("fileInput") as HTMLInputElement | null;
                const imageUrl = document.getElementById("imageUrl") as HTMLInputElement | null;
                const imgPreview = document.getElementById("imgPreview") as HTMLImageElement | null;

                if (!uploadBtn || !fileInput || !imageUrl) return;

                uploadBtn.onclick = () => fileInput.click();

                fileInput.onchange = async () => {
                    const f = fileInput.files?.[0];
                    if (!f) return;

                    try {
                        uploadBtn.disabled = true;
                        uploadBtn.textContent = "Upload...";

                        const url = await uploadComponentTypeImage(x.partNumber, f);
                        imageUrl.value = url;

                        if (imgPreview) {
                            imgPreview.src = url;
                            imgPreview.style.display = "block";
                        }
                    } catch (err: any) {
                        Swal.showValidationMessage(err?.message || "Upload failed");
                    } finally {
                        uploadBtn.disabled = false;
                        uploadBtn.textContent = "Uploader";
                        fileInput.value = "";
                    }
                };
            },
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: "Sauvegarder",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#6b7a12",

            preConfirm: () => {
                const supplier = (document.getElementById("supplier") as HTMLInputElement)?.value?.trim();
                if (!supplier) {
                    Swal.showValidationMessage("Supplier est obligatoire");
                    return;
                }

                const projectIdRaw = (document.getElementById("projectId") as HTMLSelectElement)?.value;
                if (!projectIdRaw) {
                    Swal.showValidationMessage("Projet est obligatoire");
                    return;
                }

                const familyIdRaw = (document.getElementById("familyId") as HTMLSelectElement)?.value;
                if (!familyIdRaw) {
                    Swal.showValidationMessage("Famille est obligatoire");
                    return;
                }

                const typeVal = (document.getElementById("type") as HTMLSelectElement)?.value?.trim();
                if (!typeVal) {
                    Swal.showValidationMessage("Type est obligatoire");
                    return;
                }

                const bd = toNumOrNull((document.getElementById("batchDigits") as HTMLInputElement)?.value);
                const sd = toNumOrNull((document.getElementById("serialDigits") as HTMLInputElement)?.value);

                if (bd !== null && bd <= 0) {
                    Swal.showValidationMessage("Batch Digits doit être > 0 ou vide");
                    return;
                }
                if (sd !== null && sd <= 0) {
                    Swal.showValidationMessage("Serial Digits doit être > 0 ou vide");
                    return;
                }

                const bp = (document.getElementById("batchPrefix") as HTMLInputElement)?.value?.trim() || "";
                const sp = (document.getElementById("serialPrefix") as HTMLInputElement)?.value?.trim() || "";
                const imageUrl = (document.getElementById("imageUrl") as HTMLInputElement)?.value?.trim() || "";

                const payload: UpdateComponentTypeRequest = {
                    supplier,
                    description: (document.getElementById("description") as HTMLTextAreaElement)?.value?.trim() || undefined,

                    batchPrefix: bp ? bp : null,
                    batchDigits: bd,

                    serialPrefix: sp ? sp : null,
                    serialDigits: sd,

                    rotation: toNumOrNull((document.getElementById("rotation") as HTMLInputElement)?.value),
                    plisMax: toNumOrNull((document.getElementById("plisMax") as HTMLInputElement)?.value),
                    largeur: toNumOrNull((document.getElementById("largeur") as HTMLInputElement)?.value),

                    projectId: Number(projectIdRaw),
                    familyId: Number(familyIdRaw), // ✅ NEW
                    type: typeVal as ComponentClass,
                    imageUrl: imageUrl ? imageUrl : null,
                };

                return payload;
            },
        });

        if (!value) return;

        try {
            await updateComponentType(x.partNumber, value as UpdateComponentTypeRequest);
            await Swal.fire({ icon: "success", title: "Mis à jour", confirmButtonColor: "#6b7a12" });
            onChanged();
        } catch (e: any) {
            await Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Update failed",
                confirmButtonColor: "#6b7a12",
            });
        }
    }

    async function onDelete(x: ComponentTypeResponse) {
        const ok = await Swal.fire({
            icon: "warning",
            title: `Supprimer ${x.partNumber} ?`,
            text: "Cette action est irréversible.",
            showCancelButton: true,
            confirmButtonText: "Supprimer",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#ef4444",
        });

        if (!ok.isConfirmed) return;

        try {
            await deleteComponentType(x.partNumber);
            await Swal.fire({ icon: "success", title: "Supprimé", confirmButtonColor: "#6b7a12" });
            onChanged();
        } catch (e: any) {
            await Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.message || "Delete failed",
                confirmButtonColor: "#6b7a12",
            });
        }
    }

    function ruleLabel(prefix: string | null, digits: number | null) {
        if (!digits) return "-";
        const p = prefix ?? "";
        return `${p}${p ? " + " : ""}${digits} chiffres`;
    }

    function projectLabel(x: ComponentTypeResponse) {
        if (x.projectCode && x.projectName) return `${x.projectCode} — ${x.projectName}`;
        const p = projects.find((pp) => pp.id === x.projectId);
        return p ? `${p.code} — ${p.name}` : "-";
    }

    return (
        <div className="ct-card">
            <div className="ct-card-header">
                <h3 className="ct-card-title">Types de composants</h3>
                <span className="ct-badge">● {data.length} item(s)</span>
            </div>

            <div className="ct-card-body">
                <div className="ct-table-wrap">
                    <table className="ct-table">
                        <thead>
                        <tr>
                            <th className="ct-th">Référence</th>
                            <th className="ct-th">Fournisseur</th>
                            <th className="ct-th">Type</th>
                            <th className="ct-th">Famille</th>
                            <th className="ct-th">Projet *</th>
                            <th className="ct-th">Image</th>
                            <th className="ct-th">Règle du lot</th>
                            <th className="ct-th">Règle du numéro de série</th>
                            <th className="ct-th">Rotation</th>
                            <th className="ct-th">Plis max</th>
                            <th className="ct-th">Largeur</th>
                            <th className="ct-th">Actions</th>
                        </tr>
                        </thead>

                        <tbody>
                        {data.map((x) => (
                            <tr key={x.partNumber} className="ct-tr">
                                <td className="ct-td">{x.partNumber}</td>
                                <td className="ct-td">{x.supplier}</td>
                                <td className="ct-td">{x.type ?? "-"}</td>
                                <td className="ct-td">{x.familyName ?? "-"}</td>
                                <td className="ct-td">{projectLabel(x)}</td>

                                <td className="ct-td">
                                    {x.imageUrl ? (
                                        <img
                                            src={x.imageUrl}
                                            alt="img"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                Swal.fire({
                                                    imageUrl: x.imageUrl!,
                                                    showCloseButton: true,
                                                    showConfirmButton: false,
                                                    width: 900,
                                                });
                                            }}
                                            style={{
                                                width: 38,
                                                height: 38,
                                                borderRadius: 10,
                                                objectFit: "cover",
                                                border: "1px solid rgba(15,23,42,0.10)",
                                                background: "#fff",
                                                cursor: "zoom-in",
                                            }}
                                        />
                                    ) : (
                                        "-"
                                    )}
                                </td>

                                <td className="ct-td">{ruleLabel(x.batchPrefix, x.batchDigits)}</td>
                                <td className="ct-td">{ruleLabel(x.serialPrefix, x.serialDigits)}</td>
                                <td className="ct-td">{x.rotation ?? "-"}</td>
                                <td className="ct-td">{x.plisMax ?? "-"}</td>
                                <td className="ct-td">{x.largeur ?? "-"}</td>

                                <td className="ct-td">
                                    <div
                                        style={{
                                            display: "flex",
                                            gap: 8,
                                            flexWrap: "wrap",
                                            alignItems: "center",
                                            justifyContent: "flex-start",
                                        }}
                                    >
                                        <button
                                            className="ct-btn ct-btn-primary"
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onEdit(x);
                                            }}
                                        >
                                            Modifier
                                        </button>

                                        <button
                                            className="ct-btn ct-btn-dark"
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openAssets(x.partNumber);
                                            }}
                                        >
                                            Assets
                                        </button>

                                        <button
                                            className="ct-btn ct-btn-dark"
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                generateComponentTypeMiniCardPdf(
                                                    {
                                                        partNumber: x.partNumber,
                                                        type: x.type,
                                                        supplier: x.supplier,
                                                        project: x.projectCode
                                                            ? `${x.projectCode}${x.projectName ? " — " + x.projectName : ""}`
                                                            : "—",
                                                        family: x.familyName,
                                                        description: x.description,
                                                        imageUrl: x.imageUrl,
                                                    },
                                                    {
                                                        headerLine: "Sage Traçabilité • Store",
                                                        qrValue: `${window.location.origin}/component-types/${encodeURIComponent(x.partNumber)}`,
                                                        qrSizeMm: 12,
                                                    }
                                                );
                                            }}
                                        >
                                            Carte PDF
                                        </button>

                                        <button
                                            className="ct-btn ct-btn-danger"
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDelete(x);
                                            }}
                                        >
                                            Supprimer
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>

                    {(projects?.length ?? 0) === 0 ? (
                        <div style={{ marginTop: 10, fontSize: 12, fontWeight: 800, color: "#b45309" }}>
                            ⚠️ Liste des projets vide ou non chargée (vérifie /api/projects).
                        </div>
                    ) : null}

                    {(families?.length ?? 0) === 0 ? (
                        <div style={{ marginTop: 10, fontSize: 12, fontWeight: 800, color: "#b45309" }}>
                            ⚠️ Liste des familles vide ou non chargée (vérifie /api/families).
                        </div>
                    ) : null}
                </div>
            </div>

            {/* ✅ MODAL ASSETS */}
            <ComponentTypeAssetsModal open={assetsOpen} partNumber={assetsPn} onClose={closeAssets} />
        </div>
    );
}

// ✅ helpers
function toNumOrNull(v: string): number | null {
    const s = (v ?? "").trim();
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
}

function escapeHtml(str: string) {
    return (str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
