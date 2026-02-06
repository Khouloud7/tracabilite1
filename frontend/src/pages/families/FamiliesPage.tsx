import { useEffect, useState } from "react";
import Swal from "sweetalert2";

import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";
import { getErrorMessage } from "../../lib/api/http";

import type { FamilyResponse } from "../../lib/types/componentTypes";
import {
    createFamily,
    deleteFamily,
    listFamilies,
    updateFamily,
} from "../../lib/api/families.api";

import "../component-types/component-types.css";

const BRAND = "#6b7a12";

async function swalSuccess(title: string, text?: string) {
    await Swal.fire({
        icon: "success",
        title,
        text,
        confirmButtonText: "OK",
        confirmButtonColor: BRAND,
    });
}

async function swalError(title: string, text?: string) {
    await Swal.fire({
        icon: "error",
        title,
        text,
        confirmButtonText: "OK",
        confirmButtonColor: BRAND,
    });
}

export default function FamiliesPage() {
    const [items, setItems] = useState<FamilyResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    async function refresh() {
        try {
            setError(null);
            setLoading(true);
            const data = await listFamilies();
            setItems(Array.isArray(data) ? data : []);
        } catch (e) {
            setError(getErrorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        refresh();
    }, []);

    async function onCreate() {
        const { value } = await Swal.fire({
            title: "Ajouter une nouvelle famille",
            input: "text",
            inputPlaceholder: "Ex : tissu, fil, accessoire…",
            showCancelButton: true,
            confirmButtonText: "Créer",
            cancelButtonText: "Annuler",
            confirmButtonColor: BRAND,
            focusConfirm: false,
            preConfirm: (v) => {
                const name = (v ?? "").trim();
                if (!name) {
                    Swal.showValidationMessage("Le nom de la famille est obligatoire.");
                    return;
                }
                return name;
            },
        });

        if (!value) return;

        try {
            await createFamily(value);
            await swalSuccess("Famille créée", `✅ "${value}" a été ajoutée.`);
            await refresh();
        } catch (e: any) {
            await swalError("Erreur", getErrorMessage(e));
        }
    }

    async function onEdit(x: FamilyResponse) {
        const { value } = await Swal.fire({
            title: "Modifier la famille",
            html: `
        <div style="text-align:left; display:flex; flex-direction:column; gap:8px">
          <div style="font-size:12px; font-weight:900; color:#64748b">Nom</div>
          <input id="famName" class="ct-swal-input" value="${escapeHtml(x.name)}" />
          <div style="font-size:12px; font-weight:800; color:#64748b">ID : ${x.id}</div>
        </div>
        <style>
          .ct-swal-input{
            width:100% !important;
            margin:0 !important;
            height:40px;
            padding:8px 10px;
            border-radius:12px;
            border:1px solid rgba(15,23,42,0.15);
            outline:none;
            box-sizing:border-box;
          }
        </style>
      `,
            showCancelButton: true,
            confirmButtonText: "Sauvegarder",
            cancelButtonText: "Annuler",
            confirmButtonColor: BRAND,
            focusConfirm: false,
            preConfirm: () => {
                const name = (document.getElementById("famName") as HTMLInputElement)
                    ?.value?.trim();
                if (!name) {
                    Swal.showValidationMessage("Le nom de la famille est obligatoire.");
                    return;
                }
                return name;
            },
        });

        if (!value) return;

        try {
            await updateFamily(x.id, value);
            await swalSuccess("Famille mise à jour", `✅ Nouveau nom : "${value}"`);
            await refresh();
        } catch (e: any) {
            await swalError("Erreur", getErrorMessage(e));
        }
    }

    async function onDelete(x: FamilyResponse) {
        const ok = await Swal.fire({
            icon: "warning",
            title: `Supprimer "${x.name}" ?`,
            text: "Cette action est irréversible. Si cette famille est utilisée par des Component Types, le backend peut refuser la suppression.",
            showCancelButton: true,
            confirmButtonText: "Supprimer",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#ef4444",
            focusCancel: true,
        });

        if (!ok.isConfirmed) return;

        try {
            await deleteFamily(x.id);
            await swalSuccess("Famille supprimée", `🗑️ "${x.name}" a été supprimée.`);
            await refresh();
        } catch (e: any) {
            await swalError("Suppression impossible", getErrorMessage(e));
        }
    }

    return (
        <div className="ct-page">
            <div className="ct-header">
                <div>
                    <h1 className="ct-title">Familles</h1>
                    <p className="ct-subtitle">
                        Administration : créer / modifier / supprimer les familles des Component Types.
                    </p>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <button className="ct-btn ct-btn-primary" type="button" onClick={onCreate}>
                        + Nouvelle famille
                    </button>
                    <span className="ct-badge">● Configuration</span>
                </div>
            </div>

            {loading ? (
                <Loader />
            ) : error ? (
                <ErrorState message={error} />
            ) : (
                <div className="ct-card">
                    <div className="ct-card-header">
                        <h3 className="ct-card-title">Liste des familles</h3>
                        <span className="ct-badge">● {items.length} élément(s)</span>
                    </div>

                    <div className="ct-card-body">
                        <div className="ct-table-wrap">
                            <table className="ct-table" style={{ minWidth: 600 }}>
                                <thead>
                                <tr>
                                    <th className="ct-th">ID</th>
                                    <th className="ct-th">Nom</th>
                                    <th className="ct-th">Actions</th>
                                </tr>
                                </thead>
                                <tbody>
                                {items.map((x) => (
                                    <tr key={x.id} className="ct-tr">
                                        <td className="ct-td">{x.id}</td>
                                        <td className="ct-td">{x.name}</td>
                                        <td className="ct-td">
                                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                                <button className="ct-btn ct-btn-primary" type="button" onClick={() => onEdit(x)}>
                                                    Modifier
                                                </button>
                                                <button className="ct-btn ct-btn-danger" type="button" onClick={() => onDelete(x)}>
                                                    Supprimer
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>

                            {items.length === 0 ? (
                                <div className="ct-modal-empty">Aucune famille.</div>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function escapeHtml(str: string) {
    return (str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
