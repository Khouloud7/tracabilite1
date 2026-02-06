import { useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";

import PageHeader from "../../components/shared/PageHeader";
import Loader from "../../components/shared/Loader";
import ErrorState from "../../components/shared/ErrorState";

import { adminCreateProject, adminDeleteProject, listProjects } from "../../lib/api/projects.api";
import type { ProjectResponse } from "../../lib/types/projects";
import { getErrorMessage } from "../../lib/api/http";

export default function ProjectsPage() {
    const [items, setItems] = useState<ProjectResponse[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [name, setName] = useState("");

    // ✅ pagination
    const size = 7;
    const [page, setPage] = useState(0);

    const canCreate = useMemo(() => {
        return name.trim().length > 0 && !loading;
    }, [name, loading]);

    async function load(resetPage = true) {
        setLoading(true);
        try {
            setError(null);
            const data = await listProjects();
            setItems(Array.isArray(data) ? data : []);
            if (resetPage) setPage(0);
        } catch (e: any) {
            setItems([]);
            setError(getErrorMessage(e));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / size));
    const safePage = Math.min(page, totalPages - 1);

    const pageItems = useMemo(() => {
        const start = safePage * size;
        return items.slice(start, start + size);
    }, [items, safePage]);

    async function create() {
        if (!canCreate) return;

        setLoading(true);
        try {
            await adminCreateProject({ name: name.trim() });

            await Swal.fire({
                icon: "success",
                title: "Projet ajouté",
                text: "Le projet a été créé avec succès.",
                confirmButtonColor: "#6b7a12",
            });

            setName("");
            await load(true); // ✅ reset page
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.response?.data?.message || getErrorMessage(e),
            });
        } finally {
            setLoading(false);
        }
    }

    async function remove(p: ProjectResponse) {
        const res = await Swal.fire({
            icon: "warning",
            title: "Supprimer ce projet ?",
            html: `<div style="text-align:left">
                    <div><b>Code:</b> ${p.code}</div>
                    <div><b>Nom:</b> ${p.name}</div>
                  </div>`,
            showCancelButton: true,
            confirmButtonText: "Supprimer",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#b91c1c",
        });

        if (!res.isConfirmed) return;

        setLoading(true);
        try {
            await adminDeleteProject(p.id);

            await Swal.fire({
                icon: "success",
                title: "Supprimé",
                text: "Le projet a été supprimé.",
                confirmButtonColor: "#6b7a12",
            });

            // ✅ reload sans reset brutal si possible
            await load(false);

            // si la page devient vide après suppression, on recule d'une page
            const newTotal = total - 1;
            const newTotalPages = Math.max(1, Math.ceil(newTotal / size));
            setPage((prev) => Math.min(prev, newTotalPages - 1));
        } catch (e: any) {
            Swal.fire({
                icon: "error",
                title: "Erreur",
                text: e?.response?.data?.error || e?.response?.data?.message || getErrorMessage(e),
            });
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
            <PageHeader title="Projects" subtitle="Admin : gérer la liste des projets (code généré automatiquement)." />

            <div style={styles.card}>
                <div style={styles.cardTop}>
                    <div>
                        <div style={styles.cardTitle}>Ajouter un projet</div>
                        <div style={styles.cardSub}>Saisissez uniquement le nom. Le code est auto-généré.</div>
                    </div>

                    <div style={styles.actions}>
                        <button
                            style={{ ...styles.btn, ...styles.btnGhost }}
                            onClick={() => load(true)}
                            disabled={loading}
                            type="button"
                        >
                            Actualiser
                        </button>

                        <button
                            style={{ ...styles.btn, ...styles.btnPrimary, opacity: canCreate ? 1 : 0.6 }}
                            onClick={create}
                            disabled={!canCreate}
                            type="button"
                        >
                            Ajouter
                        </button>
                    </div>
                </div>

                <div style={{ height: 12 }} />

                <label style={styles.label}>
                    Nom du projet
                    <input
                        style={styles.input}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="ex: Projet BMW"
                        disabled={loading}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                create();
                            }
                        }}
                    />
                </label>
            </div>

            <div style={{ height: 14 }} />

            <div style={styles.card}>
                <div style={styles.cardTop}>
                    <div>
                        <div style={styles.cardTitle}>Liste</div>
                        <div style={styles.cardSub}>
                            {total} projet(s) • page {safePage + 1} / {totalPages}
                        </div>
                    </div>

                    {/* ✅ pager */}
                    <div style={styles.actions}>
                        <button
                            style={styles.btn}
                            type="button"
                            disabled={loading || safePage <= 0}
                            onClick={() => setPage((p) => Math.max(0, p - 1))}
                        >
                            ← Précédent
                        </button>

                        <button
                            style={styles.btn}
                            type="button"
                            disabled={loading || safePage >= totalPages - 1}
                            onClick={() => setPage((p) => p + 1)}
                        >
                            Suivant →
                        </button>
                    </div>
                </div>

                <div style={{ height: 12 }} />

                {loading ? (
                    <Loader />
                ) : error ? (
                    <ErrorState message={error} />
                ) : total === 0 ? (
                    <div style={{ color: "#64748b", fontWeight: 800 }}>Aucun projet.</div>
                ) : (
                    <>
                        <div style={styles.tableWrap}>
                            <table style={styles.table}>
                                <thead>
                                <tr>
                                    <th style={styles.th}>ID</th>
                                    <th style={styles.th}>Code (auto)</th>
                                    <th style={styles.th}>Nom</th>
                                    <th style={{ ...styles.th, textAlign: "right" }}>Actions</th>
                                </tr>
                                </thead>
                                <tbody>
                                {pageItems.map((p) => (
                                    <tr key={p.id}>
                                        <td style={styles.td}>{p.id}</td>
                                        <td style={styles.td}>{p.code}</td>
                                        <td style={styles.td}>{p.name}</td>

                                        <td style={{ ...styles.td, textAlign: "right" }}>
                                            <button
                                                type="button"
                                                disabled={loading}
                                                onClick={() => remove(p)}
                                                style={{
                                                    ...styles.btn,
                                                    height: 34,
                                                    padding: "0 12px",
                                                    borderRadius: 12,
                                                    borderColor: "rgba(185, 28, 28, 0.25)",
                                                    background: "rgba(185, 28, 28, 0.06)",
                                                    color: "#b91c1c",
                                                    fontWeight: 950,
                                                }}
                                            >
                                                Supprimer
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>

                        {/* ✅ footer pager info */}
                        <div style={styles.pagerInfo}>
                            <span style={{ color: "#64748b", fontWeight: 800, fontSize: 12 }}>
                                Affichage {safePage * size + 1}–{Math.min((safePage + 1) * size, total)} sur {total}
                            </span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    card: {
        background: "white",
        border: "1px solid rgba(15, 23, 42, 0.08)",
        borderRadius: 18,
        padding: 16,
        boxShadow: "0 18px 40px rgba(2, 6, 23, 0.06)",
    },
    cardTop: {
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
    },
    cardTitle: { fontSize: 14, fontWeight: 950, color: "#0f172a" },
    cardSub: { marginTop: 4, fontSize: 12, fontWeight: 800, color: "#64748b" },

    label: { display: "grid", gap: 6, fontSize: 12, fontWeight: 900, color: "#64748b" },
    input: {
        width: "100%",
        padding: "10px 12px",
        borderRadius: 14,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        outline: "none",
        background: "white",
        fontSize: 13,
        fontWeight: 800,
        color: "#0f172a",
    },

    actions: { display: "flex", gap: 10, flexWrap: "wrap" },
    btn: {
        height: 40,
        padding: "0 14px",
        borderRadius: 16,
        border: "1px solid rgba(15, 23, 42, 0.12)",
        background: "white",
        color: "#0f172a",
        fontWeight: 950,
        cursor: "pointer",
        userSelect: "none",
    },
    btnPrimary: {
        background: "linear-gradient(135deg, #6b7a12 0%, #3f4a07 100%)",
        color: "white",
        border: "1px solid rgba(255,255,255,0.2)",
        boxShadow: "0 14px 30px rgba(107, 122, 18, 0.25)",
    },
    btnGhost: { background: "rgba(15, 23, 42, 0.04)" },

    tableWrap: { overflow: "auto", borderRadius: 16, border: "1px solid rgba(15,23,42,0.08)" },
    table: { width: "100%", borderCollapse: "separate", borderSpacing: 0, background: "white" },
    th: {
        textAlign: "left",
        fontSize: 12,
        fontWeight: 950,
        color: "#334155",
        padding: "12px 12px",
        borderBottom: "1px solid rgba(15,23,42,0.08)",
        background: "rgba(15,23,42,0.02)",
        position: "sticky",
        top: 0,
    },
    td: {
        fontSize: 13,
        fontWeight: 800,
        color: "#0f172a",
        padding: "12px 12px",
        borderBottom: "1px solid rgba(15,23,42,0.06)",
        whiteSpace: "nowrap",
        verticalAlign: "middle",
    },
    pagerInfo: {
        marginTop: 10,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10,
        flexWrap: "wrap",
    },
};
